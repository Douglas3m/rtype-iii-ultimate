// Carregador Assíncrono de Sprites HD Transparentes para R-TYPE III Ultimate (60 FPS PC & Android)
window.RTypeSprites = (() => {
  const MANIFEST = {
    // 6 Naves Jogáveis + Nave Aliada Espelho
    ship_r90: 'assets/sprites/ship_r90.png',
    ship_shadow: 'assets/sprites/ship_shadow.png',
    ship_titan: 'assets/sprites/ship_titan.png',
    ship_valkyrie: 'assets/sprites/ship_valkyrie.png',
    ship_hyperion: 'assets/sprites/ship_hyperion.png',
    ship_phantom: 'assets/sprites/ship_phantom.png',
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

    // Criaturas Orgânicas Bydo
    creature_wasp: 'assets/sprites/creature_wasp.png',
    creature_spider: 'assets/sprites/creature_spider.png',
    creature_eye: 'assets/sprites/creature_eye.png',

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

    // 4 Mega Chefões HD
    boss_titan: 'assets/sprites/boss_titan.png',
    boss_dreadnought: 'assets/sprites/boss_dreadnought.png',
    boss_queen: 'assets/sprites/boss_queen.png',
    boss_sentinel: 'assets/sprites/boss_sentinel.png',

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

  const cache = Object.create(null);

  if (typeof Image !== 'undefined') {
    for (const key in MANIFEST) {
      const img = new Image();
      img.decoding = 'async';
      img.src = MANIFEST[key];
      cache[key] = img;
    }
  }

  function get(key) {
    const img = cache[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }

  function draw(ctx, key, x, y, targetW, targetH, rot = 0, alpha = 1) {
    const img = get(key);
    if (!img) return false;
    let w = targetW;
    let h = targetH;
    if (!h && w) h = w * (img.naturalHeight / img.naturalWidth);
    if (!w && h) w = h * (img.naturalWidth / img.naturalHeight);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
    ctx.restore();
    return true;
  }

  return { get, draw };
})();
