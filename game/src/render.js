// EMBERFALL ISLE — Renderer (Dependency-free 2D Canvas)
// Camera: TILE_SIZE = 40, centered on hero, clamped to map bounds.

let floaters = [];

export function addFloater(text, x, y) {
  floaters.push({
    text,
    x,
    y,
    vy: -1.2,
    alpha: 1.0,
    life: 1.0
  });
}

function getCamera(world, canvasWidth, canvasHeight, tileSize) {
  const mapPx = world.mapSize * tileSize;
  const heroX = (world.hero ? world.hero.x : world.mapSize / 2) * tileSize;
  const heroY = (world.hero ? world.hero.y : world.mapSize / 2) * tileSize;
  
  let camX = heroX - canvasWidth / 2;
  let camY = heroY - canvasHeight / 2;
  
  camX = Math.max(0, Math.min(camX, mapPx - canvasWidth));
  camY = Math.max(0, Math.min(camY, mapPx - canvasHeight));
  
  return { x: camX, y: camY };
}

export function drawWorld(ctx, world, dt) {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const TS = 40;
  
  // Update floaters
  for (let i = floaters.length - 1; i >= 0; i--) {
    let f = floaters[i];
    f.y += f.vy * (dt || 0.016) * 60;
    f.life -= (dt || 0.016) * 0.8;
    f.alpha = Math.max(0, f.life);
    if (f.life <= 0) {
      floaters.splice(i, 1);
    }
  }

  const cam = getCamera(world, cw, ch, TS);
  
  ctx.save();
  ctx.clearRect(0, 0, cw, ch);
  
  // 1. Background / Sea (Deep blue with subtle wave shimmer)
  ctx.fillStyle = '#112233';
  ctx.fillRect(0, 0, cw, ch);
  
  // Draw tiles
  if (world && world.tiles) {
    for (let tile of world.tiles) {
      const tx = tile.x * TS - cam.x;
      const ty = tile.y * TS - cam.y;
      
      if (tx + TS < 0 || tx > cw || ty + TS < 0 || ty > ch) continue;
      
      if (tile.type === 'sea') {
        ctx.fillStyle = '#1b3b5f';
      } else if (tile.type === 'shore') {
        ctx.fillStyle = '#c2b280';
      } else {
        // grass with slight pseudo-random shade variation
        const shade = ((tile.x * 7 + tile.y * 13) % 5);
        ctx.fillStyle = shade === 0 ? '#4e7c32' : (shade === 1 ? '#558636' : '#47732d');
      }
      ctx.fillRect(tx, ty, TS + 0.5, TS + 0.5);
    }
  }
  
  // 2. Wolf Den
  if (world && world.wolfDen) {
    const wx = world.wolfDen.x * TS - cam.x + TS / 2;
    const wy = world.wolfDen.y * TS - cam.y + TS / 2;
    ctx.save();
    ctx.fillStyle = '#221111';
    ctx.beginPath();
    ctx.arc(wx, wy, TS * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#442222';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Cave interior
    ctx.fillStyle = '#0a0505';
    ctx.beginPath();
    ctx.arc(wx, wy, TS * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  
  // 3. Resources (Trees, Rocks, Bushes)
  if (world && world.resources) {
    for (let r of world.resources) {
      if (r.amount <= 0) continue;
      const rx = r.x * TS - cam.x + TS / 2;
      const ry = r.y * TS - cam.y + TS / 2;
      
      ctx.save();
      if (r.kind === 'tree') {
        // Trunk
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(rx - 5, ry - 2, 10, 16);
        // Canopy
        ctx.fillStyle = '#2e5a17';
        ctx.beginPath();
        ctx.arc(rx, ry - 12, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3a721e';
        ctx.beginPath();
        ctx.arc(rx - 4, ry - 15, 12, 0, Math.PI * 2);
        ctx.fill();
      } else if (r.kind === 'rock') {
        // Boulder
        ctx.fillStyle = '#78828a';
        ctx.beginPath();
        ctx.arc(rx, ry + 4, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9aa5af';
        ctx.beginPath();
        ctx.arc(rx - 3, ry, 9, 0, Math.PI * 2);
        ctx.fill();
      } else if (r.kind === 'bush') {
        // Berry Bush
        ctx.fillStyle = '#346b27';
        ctx.beginPath();
        ctx.arc(rx, ry + 4, 12, 0, Math.PI * 2);
        ctx.fill();
        // Berries
        ctx.fillStyle = '#d92b2b';
        const bpos = [[-4, 2], [5, -3], [-2, -6], [4, 6]];
        for (let bp of bpos) {
          ctx.beginPath();
          ctx.arc(rx + bp[0], ry + bp[1], 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // 4. Buildings (Campfire, Shelter, Torch)
  if (world && world.buildings) {
    for (let b of world.buildings) {
      const bx = b.x * TS - cam.x + TS / 2;
      const by = b.y * TS - cam.y + TS / 2;
      
      ctx.save();
      if (b.kind === 'campfire') {
        // Stone ring
        ctx.fillStyle = '#555555';
        ctx.beginPath();
        ctx.arc(bx, by + 4, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#222222';
        ctx.beginPath();
        ctx.arc(bx, by + 4, 9, 0, Math.PI * 2);
        ctx.fill();
        
        if (b.lit) {
          // Unlit logs base
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(bx - 10, by - 2, 20, 5);
          ctx.fillRect(bx - 5, by - 8, 10, 16);

          // Animated / glowing flame
          const flicker = Math.sin(Date.now() * 0.02) * 3;
          ctx.fillStyle = '#ff7700';
          ctx.beginPath();
          ctx.arc(bx, by + 2 - flicker * 0.5, 8 + flicker * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffcc00';
          ctx.beginPath();
          ctx.arc(bx, by, 5 + flicker * 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Unlit logs
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(bx - 10, by - 2, 20, 5);
          ctx.fillRect(bx - 5, by - 8, 10, 16);
        }
      } else if (b.kind === 'shelter') {
        // Wooden palisade / shelter
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(bx - 18, by - 12, 36, 24);
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(bx - 14, by - 16, 28, 8);
        // Roof lines
        ctx.strokeStyle = '#3d2615';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx - 20, by - 12);
        ctx.lineTo(bx, by - 26);
        ctx.lineTo(bx + 20, by - 12);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 5. Wolves
  if (world && world.wolves) {
    const timeSec = Date.now() * 0.01;
    for (let w of world.wolves) {
      const wx = w.x * TS - cam.x + TS / 2;
      const wy = w.y * TS - cam.y + TS / 2;
      
      ctx.save();
      // Wolf body
      ctx.fillStyle = '#2a2a2a';
      ctx.beginPath();
      ctx.ellipse(wx, wy, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // Head & Red glowing eyes
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(wx + 10, wy - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      
      // Glowing red eyes with halo (bigger and brighter)
      const eyeFlicker = 0.9 + Math.sin(timeSec * 2 + w.id) * 0.3;
      ctx.fillStyle = '#ff0000';
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 14 * eyeFlicker;
      ctx.beginPath();
      ctx.arc(wx + 12, wy - 8, 3.5, 0, Math.PI * 2);
      ctx.arc(wx + 16, wy - 8, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffcccc';
      ctx.beginPath();
      ctx.arc(wx + 12, wy - 8, 1.5, 0, Math.PI * 2);
      ctx.arc(wx + 16, wy - 8, 1.5, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
    }
  }

  // 6. Hero Ash
  if (world && world.hero) {
    const h = world.hero;
    const hx = h.x * TS - cam.x + TS / 2;
    const hy = h.y * TS - cam.y + TS / 2;
    
    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 14, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Body / Orange Cloak (Ash)
    ctx.fillStyle = '#d96b27';
    ctx.beginPath();
    ctx.arc(hx, hy + 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b34d12';
    ctx.beginPath();
    ctx.arc(hx, hy + 5, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Head / Face
    ctx.fillStyle = '#f0c29a';
    ctx.beginPath();
    ctx.arc(hx, hy - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    
    // Warm rim-light at night
    const timeOfDayHero = world ? (world.timeOfDay || 0) : 0;
    const dayDurationHero = world ? (world.dayDuration || 75) : 75;
    const phaseHero = timeOfDayHero / dayDurationHero;
    const isNightHero = phaseHero > 0.6 || phaseHero < 0.1 || (phaseHero >= 0.5 && phaseHero <= 0.6) || (phaseHero >= 0.1 && phaseHero <= 0.2);

    if (isNightHero) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 200, 100, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx, hy, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    
    // Torch if lit
    if (h.isTorchLit) {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(hx + 8, hy - 2, 4, 14);
      
      // Warm torch glow
      const torchGlow = ctx.createRadialGradient(hx + 10, hy - 6, 2, hx + 10, hy - 6, 100);
      torchGlow.addColorStop(0, 'rgba(255, 220, 80, 0.6)');
      torchGlow.addColorStop(0.5, 'rgba(255, 140, 20, 0.3)');
      torchGlow.addColorStop(1, 'rgba(255, 80, 0, 0)');
      ctx.fillStyle = torchGlow;
      ctx.beginPath();
      ctx.arc(hx + 10, hy - 6, 100, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff7700';
      ctx.beginPath();
      ctx.arc(hx + 10, hy - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath();
      ctx.arc(hx + 10, hy - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }

  // 7. Floating Pickup Texts
  for (let f of floaters) {
    const fx = f.x * TS - cam.x + TS / 2;
    const fy = f.y * TS - cam.y;
    ctx.save();
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = `rgba(255, 230, 100, ${f.alpha})`;
    ctx.strokeStyle = `rgba(0, 0, 0, ${f.alpha})`;
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    ctx.strokeText(f.text, fx, fy);
    ctx.fillText(f.text, fx, fy);
    ctx.restore();
  }

  // 8. Day / Night Sky and Lighting Overlay
  if (world) {
    const timeOfDay = world.timeOfDay || 0;
    const dayDuration = world.dayDuration || 75;
    const phase = timeOfDay / dayDuration; // 0 to 1
    
    // Night overlay alpha
    let nightAlpha = 0;
    if (phase > 0.6 || phase < 0.1) {
      // Nighttime
      nightAlpha = 0.38;
    } else if (phase >= 0.5 && phase <= 0.6) {
      // Dusk
      nightAlpha = (phase - 0.5) / 0.1 * 0.38;
    } else if (phase >= 0.1 && phase <= 0.2) {
      // Dawn
      nightAlpha = (0.2 - phase) / 0.1 * 0.38;
    }
    const isNight = nightAlpha > 0.1;

    if (nightAlpha > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(15, 25, 60, ${nightAlpha})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();

      // Moon and stars when isNight is true
      if (isNight) {
        ctx.save();
        ctx.fillStyle = '#ffffff';
        const starCoords = [
          [0.15 * cw, 0.12 * ch, 2], [0.35 * cw, 0.08 * ch, 1.5], [0.55 * cw, 0.18 * ch, 2.5],
          [0.75 * cw, 0.10 * ch, 1], [0.88 * cw, 0.22 * ch, 2], [0.25 * cw, 0.28 * ch, 1.5],
          [0.45 * cw, 0.25 * ch, 2], [0.65 * cw, 0.12 * ch, 1.2], [0.92 * cw, 0.08 * ch, 2.2],
          [0.08 * cw, 0.22 * ch, 1.8], [0.50 * cw, 0.05 * ch, 2], [0.80 * cw, 0.30 * ch, 1.5]
        ];
        for (let s of starCoords) {
          ctx.globalAlpha = 0.7 + Math.sin(Date.now() * 0.003 + s[0]) * 0.3;
          ctx.beginPath();
          ctx.arc(s[0], s[1], s[2], 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        const moonX = cw - 120;
        const moonY = 90;
        const moonGrad = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 50);
        moonGrad.addColorStop(0, 'rgba(255, 255, 220, 0.4)');
        moonGrad.addColorStop(1, 'rgba(255, 255, 220, 0)');
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 50, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffe0';
        ctx.beginPath();
        ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Warm firelight additively
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      
      const drawFirelight = (lx, ly, radius) => {
        const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, radius);
        grad.addColorStop(0, 'rgba(255, 255, 200, 0.85)');
        grad.addColorStop(0.35, 'rgba(255, 140, 30, 0.45)');
        grad.addColorStop(1, 'rgba(255, 80, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, radius, 0, Math.PI * 2);
        ctx.fill();
      };

      if (world.buildings) {
        for (let b of world.buildings) {
          if (b.kind === 'campfire' && b.lit) {
            const bx = b.x * TS - cam.x + TS / 2;
            const by = b.y * TS - cam.y + TS / 2;
            drawFirelight(bx, by, 160);
          }
        }
      }

      if (world.hero && world.hero.isTorchLit) {
        const hx = world.hero.x * TS - cam.x + TS / 2;
        const hy = world.hero.y * TS - cam.y + TS / 2;
        drawFirelight(hx + 10, hy - 6, 120);
      }

      ctx.restore();

      // Re-draw campfire flames and hero after darkness overlay so they are never covered by darkness
      if (world.buildings) {
        for (let b of world.buildings) {
          if (b.kind === 'campfire' && b.lit) {
            const bx = b.x * TS - cam.x + TS / 2;
            const by = b.y * TS - cam.y + TS / 2;
            const flicker = Math.sin(Date.now() * 0.02) * 3;
            ctx.fillStyle = '#ff7700';
            ctx.beginPath();
            ctx.arc(bx, by + 2 - flicker * 0.5, 8 + flicker * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(bx, by, 5 + flicker * 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (world.hero) {
        const h = world.hero;
        const hx = h.x * TS - cam.x + TS / 2;
        const hy = h.y * TS - cam.y + TS / 2;
        
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(hx, hy + 14, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#d96b27';
        ctx.beginPath();
        ctx.arc(hx, hy + 2, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b34d12';
        ctx.beginPath();
        ctx.arc(hx, hy + 5, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#f0c29a';
        ctx.beginPath();
        ctx.arc(hx, hy - 6, 7, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(255, 200, 100, 0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hx, hy, 14, 0, Math.PI * 2);
        ctx.stroke();
        
        if (h.isTorchLit) {
          ctx.fillStyle = '#7a5230';
          ctx.fillRect(hx + 8, hy - 2, 4, 14);

          ctx.fillStyle = '#ff7700';
          ctx.beginPath();
          ctx.arc(hx + 10, hy - 6, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffcc00';
          ctx.beginPath();
          ctx.arc(hx + 10, hy - 6, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

export function drawHUD(ctx, world) {
  if (!world || !world.hero) return;
  const h = world.hero;
  const cw = ctx.canvas.width;

  ctx.save();
  
  // Top-left: Health & Hunger Bars + Day Counter
  const barWidth = 200;
  const barHeight = 18;
  const x0 = 24;
  const y0 = 24;

  // HP Bar
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x0, y0, barWidth, barHeight);
  const hpRatio = Math.max(0, Math.min(1, h.health / h.maxHealth));
  ctx.fillStyle = '#cc2e2e';
  ctx.fillRect(x0, y0, barWidth * hpRatio, barHeight);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, y0, barWidth, barHeight);
  
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`HP: ${Math.ceil(h.health)} / ${h.maxHealth}`, x0 + 8, y0 + 13);

  // Hunger Bar
  const y1 = y0 + barHeight + 10;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x0, y1, barWidth, barHeight);
  const hungerRatio = Math.max(0, Math.min(1, h.hunger / h.maxHunger));
  
  // Hunger warning flash when < 25
  let hungerColor = '#d9822b';
  if (h.hunger < 25 && Math.floor(Date.now() * 0.01) % 2 === 0) {
    hungerColor = '#ff2222';
  }
  ctx.fillStyle = hungerColor;
  ctx.fillRect(x0, y1, barWidth * hungerRatio, barHeight);
  ctx.strokeRect(x0, y1, barWidth, barHeight);
  
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`HUNGER: ${Math.ceil(h.hunger)} / ${h.maxHunger}`, x0 + 8, y1 + 13);

  if (h.hunger < 25) {
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#ff3333';
    ctx.fillText('⚠️ HUNGER LOW! EAT BERRIES!', x0 + barWidth + 12, y1 + 14);
  }

  // Day Counter & Time Icon (Top Right or near HP)
  const dayText = `DAY ${world.dayCount || 1} / 5`;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 3;
  ctx.textAlign = 'right';
  ctx.strokeText(dayText, cw - 30, 36);
  ctx.fillText(dayText, cw - 30, 36);

  // Bottom-Centre: Hotbar (5 slots)
  const slots = [
    { label: 'Wood', count: h.inventory.wood, key: '1' },
    { label: 'Stone', count: h.inventory.stone, key: '2' },
    { label: 'Berries', count: h.inventory.berries, key: '3' },
    { label: 'Torch', count: h.inventory.torch, key: '4' },
    { label: 'Campfire', count: h.inventory.campfireKit, key: '5' }
  ];

  const slotSize = 56;
  const slotGap = 8;
  const hotbarWidth = slots.length * slotSize + (slots.length - 1) * slotGap;
  const hx0 = (cw - hotbarWidth) / 2;
  const hy0 = ctx.canvas.height - 76;

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const sx = hx0 + i * (slotSize + slotGap);
    const isSelected = h.selectedSlot === (i + 1);

    ctx.save();
    ctx.fillStyle = isSelected ? 'rgba(50, 40, 30, 0.85)' : 'rgba(20, 20, 20, 0.75)';
    ctx.fillRect(sx, hy0, slotSize, slotSize);
    
    ctx.strokeStyle = isSelected ? '#ffaa00' : '#666666';
    ctx.lineWidth = isSelected ? 3 : 1.5;
    ctx.strokeRect(sx, hy0, slotSize, slotSize);

    // Key number
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#aaaaaa';
    ctx.textAlign = 'left';
    ctx.fillText(s.key, sx + 4, hy0 + 12);

    // Label short
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, sx + slotSize / 2, hy0 + 26);

    // Count
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText(s.count, sx + slotSize / 2, hy0 + 46);

    ctx.restore();
  }

  ctx.restore();
}

export function drawTitle(ctx, world) {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;

  // Draw background world first if available, else sunset gradient
  if (world && world.tiles) {
    drawWorld(ctx, world, 0);
  } else {
    ctx.fillStyle = '#1b3b5f';
    ctx.fillRect(0, 0, cw, ch);
  }

  // Sunset overlay tint
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, ch);
  grad.addColorStop(0, 'rgba(217, 107, 39, 0.4)');
  grad.addColorStop(1, 'rgba(20, 10, 30, 0.7)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  // Title Box & Text
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#ffaa33';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 6;
  ctx.strokeText('EMBERFALL ISLE', cw / 2, ch / 2 - 60);
  ctx.fillText('EMBERFALL ISLE', cw / 2, ch / 2 - 60);

  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#e0e0e0';
  ctx.strokeText('Survive 5 days and nights on a volcanic island', cw / 2, ch / 2 - 10);
  ctx.fillText('Survive 5 days and nights on a volcanic island', cw / 2, ch / 2 - 10);

  // Click to start banner
  const pulse = 0.8 + Math.sin(Date.now() * 0.008) * 0.2;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = `rgba(255, 230, 100, ${pulse})`;
  ctx.fillText('▶ CLICK ANYWHERE TO START SURVIVAL', cw / 2, ch / 2 + 70);

  ctx.restore();
}

export function drawEnd(ctx, world) {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;

  // Dark overlay
  ctx.save();
  ctx.fillStyle = 'rgba(10, 10, 15, 0.85)';
  ctx.fillRect(0, 0, cw, ch);

  const isSurvived = world && world.status === 'survived';
  
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillStyle = isSurvived ? '#44cc44' : '#cc3333';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 5;
  
  const headerText = isSurvived ? 'DAWN OF DAY 5 — YOU SURVIVED' : 'GAME OVER — FALLEN';
  ctx.strokeText(headerText, cw / 2, ch / 2 - 110);
  ctx.fillText(headerText, cw / 2, ch / 2 - 110);

  // Stats
  const score = world && world.score ? world.score : { daysSurvived: 0, resourcesGathered: 0, wolvesRepelled: 0 };
  
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Days Survived: ${score.daysSurvived} / 5`, cw / 2, ch / 2 - 40);
  ctx.fillText(`Resources Gathered: ${score.resourcesGathered}`, cw / 2, ch / 2 - 5);
  ctx.fillText(`Wolves Repelled: ${score.wolvesRepelled}`, cw / 2, ch / 2 + 30);

  // Restart prompt
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffaa00';
  ctx.fillText('Press R to Restart', cw / 2, ch / 2 + 95);

  ctx.restore();
}


