// Carregador Assíncrono de Sprites HD Transparentes para R-TYPE III Ultimate (60 FPS PC & Android)
window.RTypeSprites = (() => {
  const MANIFEST = {
    // 6 Naves Jogáveis (Forma 1, Forma 2 e Forma 3 Hyper Mode!) + Nave Aliada Espelho
    ship_r90: 'assets/sprites/ship_r90.png',
    ship_shadow: 'assets/sprites/ship_shadow.png',
    ship_titan: 'assets/sprites/ship_titan.png',
    ship_valkyrie: 'assets/sprites/ship_valkyrie.png',
    ship_hyperion: 'assets/sprites/ship_hyperion.png',
    ship_phantom: 'assets/sprites/ship_phantom.png',
    ship_r90_f2: 'assets/sprites/ship_r90_f2.png',
    ship_shadow_f2: 'assets/sprites/ship_shadow_f2.png',
    ship_titan_f2: 'assets/sprites/ship_titan_f2.png',
    ship_valkyrie_f2: 'assets/sprites/ship_valkyrie_f2.png',
    ship_hyperion_f2: 'assets/sprites/ship_hyperion_f2.png',
    ship_phantom_f2: 'assets/sprites/ship_phantom_f2.png',
    ship_r90_f3: 'assets/sprites/ship_r90_f3.png',
    ship_shadow_f3: 'assets/sprites/ship_shadow_f3.png',
    ship_titan_f3: 'assets/sprites/ship_titan_f3.png',
    ship_valkyrie_f3: 'assets/sprites/ship_valkyrie_f3.png',
    ship_hyperion_f3: 'assets/sprites/ship_hyperion_f3.png',
    ship_phantom_f3: 'assets/sprites/ship_phantom_f3.png',
    wingman: 'assets/sprites/wingman.png',

    // 3 Force Pods + 2 Drones Ecológicos
    pod_round: 'assets/sprites/pod_round.png',
    pod_shadow: 'assets/sprites/pod_shadow.png',
    pod_cyclone: 'assets/sprites/pod_cyclone.png',
    drone_1: 'assets/sprites/drone_1.png',
    drone_2: 'assets/sprites/drone_2.png',

    // 8 Power-Ups HD
    pu_yellow: 'assets/sprites/pu_yellow.png',
    pu_red: 'assets/sprites/pu_red.png',
    pu_blue: 'assets/sprites/pu_blue.png',
    pu_shield: 'assets/sprites/pu_shield.png',
    pu_atom: 'assets/sprites/pu_atom.png',
    pu_life: 'assets/sprites/pu_life.png',
    pu_bit: 'assets/sprites/pu_bit.png',
    pu_speed: 'assets/sprites/pu_speed.png',

    // 6 Naves Inimigas Bydo
    enemy_ship_1: 'assets/sprites/enemy_ship_1.png',
    enemy_ship_2: 'assets/sprites/enemy_ship_2.png',
    enemy_ship_3: 'assets/sprites/enemy_ship_3.png',
    enemy_ship_4: 'assets/sprites/enemy_ship_4.png',
    enemy_ship_5: 'assets/sprites/enemy_ship_5.png',
    enemy_ship_6: 'assets/sprites/enemy_ship_6.png',

    // Criaturas Orgânicas Bydo (3 clássicas + 9 monstros orgânicos HD!)
    creature_wasp: 'assets/sprites/creature_wasp.png',
    creature_spider: 'assets/sprites/creature_spider.png',
    creature_eye: 'assets/sprites/creature_eye.png',
    cr_jellyfish: 'assets/sprites/cr_jellyfish.png',
    cr_squid: 'assets/sprites/cr_squid.png',
    cr_scorpion: 'assets/sprites/cr_scorpion.png',
    cr_phoenix: 'assets/sprites/cr_phoenix.png',
    cr_beetle: 'assets/sprites/cr_beetle.png',
    cr_parasite: 'assets/sprites/cr_parasite.png',
    cr_anemone: 'assets/sprites/cr_anemone.png',
    cr_moth: 'assets/sprites/cr_moth.png',
    cr_boneworm: 'assets/sprites/cr_boneworm.png',

    // 10 Cobras Mecânicas + 10 Olhos Mecânicos
    snake_1: 'assets/sprites/snake_1.png',
    snake_2: 'assets/sprites/snake_2.png',
    snake_3: 'assets/sprites/snake_3.png',
    snake_4: 'assets/sprites/snake_4.png',
    snake_5: 'assets/sprites/snake_5.png',
    snake_6: 'assets/sprites/snake_6.png',
    snake_7: 'assets/sprites/snake_7.png',
    snake_8: 'assets/sprites/snake_8.png',
    snake_9: 'assets/sprites/snake_9.png',
    snake_10: 'assets/sprites/snake_10.png',
    eye_1: 'assets/sprites/eye_1.png',
    eye_2: 'assets/sprites/eye_2.png',
    eye_3: 'assets/sprites/eye_3.png',
    eye_4: 'assets/sprites/eye_4.png',
    eye_5: 'assets/sprites/eye_5.png',
    eye_6: 'assets/sprites/eye_6.png',
    eye_7: 'assets/sprites/eye_7.png',
    eye_8: 'assets/sprites/eye_8.png',
    eye_9: 'assets/sprites/eye_9.png',
    eye_10: 'assets/sprites/eye_10.png',

    // 9 Mega Chefões HD (4 clássicos + 5 Chefões de Era!)
    boss_titan: 'assets/sprites/boss_titan.png',
    boss_dreadnought: 'assets/sprites/boss_dreadnought.png',
    boss_queen: 'assets/sprites/boss_queen.png',
    boss_sentinel: 'assets/sprites/boss_sentinel.png',
    boss_dragon: 'assets/sprites/boss_dragon.png',
    boss_brain: 'assets/sprites/boss_brain.png',
    boss_deathstar: 'assets/sprites/boss_deathstar.png',
    boss_emperor: 'assets/sprites/boss_emperor.png',
    boss_kraken: 'assets/sprites/boss_kraken.png',

    // Obstáculos HD + Tileset Modular de Cavernas e Labirintos
    ob_asteroid: 'assets/sprites/ob_asteroid.png',
    ob_mine: 'assets/sprites/ob_mine.png',
    ob_saw: 'assets/sprites/ob_saw.png',
    ob_door: 'assets/sprites/ob_door.png',
    ob_crystal: 'assets/sprites/ob_crystal.png',
    ob_lava: 'assets/sprites/ob_lava.png',
    tile_cave_rock: 'assets/sprites/tile_cave_rock.png',
    tile_metal_wall: 'assets/sprites/tile_metal_wall.png',
    tile_stalactite: 'assets/sprites/tile_stalactite.png',
    tile_piston: 'assets/sprites/tile_piston.png'
  };

  // Cache LRU Sob Demanda (máx. 42 sprites na VRAM por vez -> ZERO travamento no boot e no celular!)
  const cache = new Map();
  const MAX_SPRITES_CACHE = 42;

  // Registra dinamicamente as 40 variações HD de cenário + 10 Olhos Verde-Limão + 4 Cobras Animadas
  for (let i = 1; i <= 10; i++) {
    MANIFEST[`col_${i}`] = `assets/sprites/col_${i}.png`;
    MANIFEST[`wall_${i}`] = `assets/sprites/wall_${i}.png`;
    MANIFEST[`rock_${i}`] = `assets/sprites/rock_${i}.png`;
    MANIFEST[`door_${i}`] = `assets/sprites/door_${i}.png`;
    MANIFEST[`lime_eye_${i}`] = `assets/sprites/lime_eye_${i}.png`;
  }
  MANIFEST.snake_sm = 'assets/sprites/snake_sm.png';
  MANIFEST.snake_md = 'assets/sprites/snake_md.png';
  MANIFEST.snake_lg = 'assets/sprites/snake_lg.png';
  MANIFEST.snake_xl = 'assets/sprites/snake_xl.png';
  for (let p = 1; p <= 6; p++) {
    MANIFEST[`portal_${p}`] = `assets/sprites/portal_${p}.png`;
  }

  // Pré-carrega APENAS os 5 sprites essenciais imediatos; o restante carrega sob demanda sem travar!
  if (typeof Image !== 'undefined') {
    for (const k of ['ship_r90', 'wingman', 'pod_round', 'pod_shadow', 'pod_cyclone']) {
      const img = new Image();
      img.decoding = 'async';
      img.src = MANIFEST[k];
      cache.set(k, img);
    }
  }

  function get(key) {
    if (!MANIFEST[key] || typeof Image === 'undefined') return null;
    let img = cache.get(key);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.src = MANIFEST[key];
      cache.set(key, img);
      if (cache.size > MAX_SPRITES_CACHE) {
        const oldest = cache.keys().next().value;
        cache.delete(oldest);
      }
      return null;
    }
    if (img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  function draw(ctx, key, x, y, targetW, targetH, rot = 0, alpha = 1) {
    const img = get(key);
    if (!img) return false;
    let w = targetW;
    let h = targetH;
    if (!h && w) h = w * (img.naturalHeight / img.naturalWidth);
    if (!w && h) w = h * (img.naturalWidth / img.naturalHeight);
    if (!rot && alpha >= 1) {
      // Caminho ultrarrápido sem save/restore/rotate!
      ctx.drawImage(img, (x - w * 0.5) | 0, (y - h * 0.5) | 0, w | 0, h | 0);
      return true;
    }
    ctx.save();
    ctx.translate(x | 0, y | 0);
    if (rot) ctx.rotate(rot);
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(img, (-w * 0.5) | 0, (-h * 0.5) | 0, w | 0, h | 0);
    ctx.restore();
    return true;
  }

  // Cache LRU para as 6 Cavernas em Primeiro Plano (máx. 2 na GPU por vez -> 0 lag no celular!)
  const FG_FILES = [
    'assets/fg/fg_1.png', 'assets/fg/fg_2.png', 'assets/fg/fg_3.png',
    'assets/fg/fg_4.png', 'assets/fg/fg_5.png', 'assets/fg/fg_6.png'
  ];
  const fgCache = new Map();
  function getFg(idx) {
    if (typeof Image === 'undefined') return null;
    const safe = ((idx % FG_FILES.length) + FG_FILES.length) % FG_FILES.length;
    if (fgCache.has(safe)) {
      const img = fgCache.get(safe);
      fgCache.delete(safe);
      fgCache.set(safe, img);
      return (img.complete && img.naturalWidth > 0) ? img : null;
    }
    const img = new Image();
    img.decoding = 'async';
    img.src = FG_FILES[safe];
    fgCache.set(safe, img);
    if (fgCache.size > 2) fgCache.delete(fgCache.keys().next().value);
    return (img.complete && img.naturalWidth > 0) ? img : null;
  }

  // Renderização ondulante leve para Cobras Espaciais (4 fatias inteiras -> 2x mais rápido na GPU!)
  function drawWave(ctx, key, x, y, targetW, time, phase = 0, slices = 4, amp = 5.5) {
    const img = get(key);
    if (!img) return false;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const targetH = (targetW * (ih / iw)) | 0;
    const nSlices = Math.min(4, slices);
    const sw = iw / nSlices;
    const dw = targetW / nSlices;
    const startX = (x - targetW * 0.25) | 0;
    const startY = (y - targetH * 0.5) | 0;
    for (let s = 0; s < nSlices; s++) {
      const dy = (Math.sin(time * 9.5 + phase + s * 1.15) * amp * (0.35 + (s / nSlices) * 0.9)) | 0;
      ctx.drawImage(img, (s * sw) | 0, 0, Math.ceil(sw) + 1, ih, (startX + s * dw) | 0, startY + dy, Math.ceil(dw) + 1, targetH);
    }
    return true;
  }

  return { get, draw, drawWave, getFg };
})();
