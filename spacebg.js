// Espaço Profundo Realista Pré-Assado (Horizontal) para R-TYPE III Ultimate — Otimizado para iGPU
window.RTypeSpaceBG = (() => {
  const STAR_COLORS = ['165,204,255', '220,236,255', '255,250,240', '255,224,178', '255,188,148'];
  // 71 Mundos Únicos (20 Fases Espaciais + 23 Cavernas + 22 Labirintos + 6 Fotos NASA)
  // Carregamento sob demanda com cache LRU (máx. 3 texturas na GPU por vez -> 0 spikes de RAM no celular!)
  const WORLD_BG_FILES = [];
  for (let i = 1; i <= 23; i++) {
    if (i <= 20) WORLD_BG_FILES.push(`assets/bg/stage_${String(i).padStart(2, '0')}.jpg`);
    WORLD_BG_FILES.push(`assets/bg/cave_${String(i).padStart(2, '0')}.jpg`);
    if (i <= 22) WORLD_BG_FILES.push(`assets/bg/lab_${String(i).padStart(2, '0')}.jpg`);
    if (i <= 6) {
      const nasaList = ['bg1_carina.jpg', 'bg2_pillars.jpg', 'bg3_andromeda.jpg', 'bg4_crab.jpg', 'bg5_whirlpool.jpg', 'bg6_orion.jpg'];
      WORLD_BG_FILES.push(`assets/bg/${nasaList[i - 1]}`);
    }
  }
  const bgCache = new Map();
  function getBgImage(idx) {
    const safeIdx = ((idx % WORLD_BG_FILES.length) + WORLD_BG_FILES.length) % WORLD_BG_FILES.length;
    if (bgCache.has(safeIdx)) {
      const img = bgCache.get(safeIdx);
      bgCache.delete(safeIdx);
      bgCache.set(safeIdx, img);
      return img;
    }
    const img = new Image();
    img.decoding = 'async';
    img.src = WORLD_BG_FILES[safeIdx];
    bgCache.set(safeIdx, img);
    if (bgCache.size > 3) {
      const oldestKey = bgCache.keys().next().value;
      bgCache.delete(oldestKey);
    }
    return img;
  }
  let bgScrollX = 0;
  let width = 960;
  let height = 540;
  let stars = [];
  let nebulae = [];
  let shootingStars = [];
  let shootTimer = 4.5;
  let planet = null;
  let moonAngle = 0.7;

  let backdropCache = null;
  let backdropKey = '';
  let nebulaA = null;
  let nebulaB = null;
  let planetSprite = null;
  let planetKey = '';

  function bakeBackdrop(w, h, st) {
    const cw = Math.max(1, Math.floor(w * 0.5));
    const ch = Math.max(1, Math.floor(h * 0.5));
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');

    const grad = g.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, st.bgTop);
    grad.addColorStop(0.5, st.bgBottom);
    grad.addColorStop(1, st.bgTop);
    g.fillStyle = grad;
    g.fillRect(0, 0, cw, ch);

    // Via Láctea horizontal vibrante + nuvens cósmicas luminosas
    g.save();
    g.translate(cw * 0.5, ch * 0.5);
    g.rotate(-0.2);
    const band = g.createLinearGradient(0, -ch * 0.34, 0, ch * 0.34);
    band.addColorStop(0, 'rgba(0,0,0,0)');
    band.addColorStop(0.28, `${st.wallAccent}18`);
    band.addColorStop(0.5, 'rgba(200,232,255,0.22)');
    band.addColorStop(0.72, 'rgba(147,112,255,0.16)');
    band.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = band;
    g.fillRect(-cw, -ch * 0.34, cw * 2, ch * 0.68);

    for (let i = 0; i < 20; i++) {
      const rx = (Math.random() - 0.5) * cw * 1.35;
      const ry = (Math.random() - 0.5) * ch * 0.28;
      const rad = 24 + Math.random() * 68;
      const rg = g.createRadialGradient(rx, ry, 2, rx, ry, rad);
      rg.addColorStop(0, i % 2 === 0 ? `${st.wallAccent}34` : 'rgba(215,238,255,0.16)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(rx, ry, rad, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // Fonte de luz estelar distante no canto superior direito (iluminação realista do setor!)
    const starLight = g.createRadialGradient(cw * 0.84, ch * 0.18, 4, cw * 0.84, ch * 0.18, cw * 0.36);
    starLight.addColorStop(0, 'rgba(255,255,255,0.32)');
    starLight.addColorStop(0.25, `${st.wallAccent}2e`);
    starLight.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = starLight;
    g.fillRect(0, 0, cw, ch);

    const vig = g.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.4, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,4,12,0.42)');
    g.fillStyle = vig;
    g.fillRect(0, 0, cw, ch);

    return c;
  }

  function bakeNebula(colA, colB) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const ng = g.createRadialGradient(128, 128, 6, 128, 128, 126);
    ng.addColorStop(0, colA);
    ng.addColorStop(0.5, colB);
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ng;
    g.fillRect(0, 0, 256, 256);
    return c;
  }

  function bakePlanet(r, hasRing, st) {
    const pad = Math.ceil(r * 2.2);
    const c = document.createElement('canvas');
    c.width = pad * 2;
    c.height = pad * 2;
    const g = c.getContext('2d');
    g.translate(pad, pad);

    if (hasRing) {
      g.save();
      g.rotate(-0.24);
      g.beginPath();
      g.ellipse(0, 0, r * 1.95, r * 0.35, 0, Math.PI, Math.PI * 2);
      g.strokeStyle = `${st.wallAccent}38`;
      g.lineWidth = Math.max(4, r * 0.13);
      g.stroke();
      g.restore();
    }

    const atmo = g.createRadialGradient(0, 0, r * 0.85, 0, 0, r * 1.24);
    atmo.addColorStop(0, `${st.wallAccent}42`);
    atmo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = atmo;
    g.beginPath();
    g.arc(0, 0, r * 1.24, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.clip();
    const bg = g.createRadialGradient(-r * 0.4, -r * 0.38, r * 0.08, 0, 0, r * 1.1);
    bg.addColorStop(0, `${st.wallAccent}cc`);
    bg.addColorStop(0.4, st.wallColor);
    bg.addColorStop(1, '#02040a');
    g.fillStyle = bg;
    g.fillRect(-r, -r, r * 2, r * 2);

    const sh = g.createRadialGradient(-r * 0.48, -r * 0.4, r * 0.4, r * 0.25, r * 0.25, r * 1.15);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(0.65, 'rgba(2,5,14,0.55)');
    sh.addColorStop(1, 'rgba(1,3,9,0.92)');
    g.fillStyle = sh;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();

    if (hasRing) {
      g.save();
      g.rotate(-0.24);
      g.beginPath();
      g.ellipse(0, 0, r * 1.95, r * 0.35, 0, 0, Math.PI);
      g.strokeStyle = `${st.wallAccent}55`;
      g.lineWidth = Math.max(4, r * 0.13);
      g.stroke();
      g.restore();
    }
    return { canvas: c, pad };
  }

  function init(w, h) {
    width = w;
    height = h;
    stars = [];
    for (let i = 0; i < 65; i++) {
      const layer = Math.random() < 0.5 ? 0 : Math.random() < 0.8 ? 1 : 2;
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        layer,
        speed: [22, 56, 125][layer] + Math.random() * 20,
        size: [1.0, 1.5, 2.2][layer],
        alpha: 0.35 + layer * 0.22,
        rgb: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        twinkle: Math.random() * Math.PI * 2
      });
    }
    nebulae = [];
    for (let i = 0; i < 3; i++) {
      nebulae.push({
        x: Math.random() * width,
        y: 80 + Math.random() * (height - 160),
        r: 150 + Math.random() * 140,
        speed: 14 + Math.random() * 16,
        tint: i % 2
      });
    }
    planet = { x: width * 0.78, y: height * 0.36, r: 58, hasRing: true };
    backdropCache = null;
    planetSprite = null;
  }

  function update(dt, reducedMotion = false) {
    const f = reducedMotion ? 0.25 : 1;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.x -= s.speed * f * dt;
      s.twinkle += dt * 2.2;
      if (s.x < -4) { s.x = width + 4; s.y = Math.random() * height; }
    }
    for (let i = 0; i < nebulae.length; i++) {
      const n = nebulae[i];
      n.x -= n.speed * f * dt;
      if (n.x + n.r < -40) { n.x = width + n.r + 40; n.y = 70 + Math.random() * (height - 140); }
    }
    if (planet) {
      planet.x -= 9 * f * dt;
      if (planet.x + planet.r * 2.2 < -40) {
        planet.x = width + planet.r * 2.4;
        planet.y = 110 + Math.random() * (height - 220);
        planet.hasRing = Math.random() < 0.75;
        planetKey = '';
      }
    }
    bgScrollX = (bgScrollX + 18 * f * dt) % (width * 2);
    moonAngle += dt * 0.25 * f;

    if (!reducedMotion) {
      shootTimer -= dt;
      if (shootTimer <= 0) {
        shootTimer = 5 + Math.random() * 7;
        shootingStars.push({
          x: width * (0.4 + Math.random() * 0.6),
          y: 45 + Math.random() * (height * 0.4),
          vx: -(460 + Math.random() * 260),
          vy: 110 + Math.random() * 140,
          life: 0.55,
          maxLife: 0.55
        });
      }
    }
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const ss = shootingStars[i];
      ss.x += ss.vx * dt;
      ss.y += ss.vy * dt;
      ss.life -= dt;
      if (ss.life <= 0) shootingStars.splice(i, 1);
    }
  }

  function draw(ctx, st, targetW = width, targetH = height) {
    const dw = targetW || width;
    const dh = targetH || height;
    const key = `${st.wallAccent}_${st.bgTop}_${width}x${height}`;
    if (!backdropCache || backdropKey !== key) {
      backdropCache = bakeBackdrop(width, height, st);
      nebulaA = bakeNebula(`${st.wallAccent}1e`, `${st.wallAccent}08`);
      nebulaB = bakeNebula('rgba(124,152,255,0.12)', 'rgba(168,85,247,0.04)');
      backdropKey = key;
    }

    // Fundo HD do Mundo Atual (Espaço, Caverna, Labirinto ou Foto NASA) com ZERO overdraw duplo!
    const bgIdx = (typeof st.bgIdx === 'number' ? st.bgIdx : Math.max(0, (st.num || 1) - 1));
    const photo = getBgImage(bgIdx);
    const hasPhoto = Boolean(photo && photo.complete && photo.naturalWidth > 0);
    if (hasPhoto) {
      const tileH = dh;
      const tileW = Math.max(dw, Math.round(tileH * (photo.naturalWidth / photo.naturalHeight)));
      const off = Math.floor(bgScrollX % (tileW * 2));
      // Desenho opaco direto (fast-path GPU sem globalAlpha nem backdropCache duplicado!)
      if (off < tileW) {
        ctx.drawImage(photo, -off, 0, tileW, tileH);
      }
      if (tileW - off < dw) {
        ctx.save();
        ctx.translate(tileW * 2 - off, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(photo, 0, 0, tileW, tileH);
        ctx.restore();
      }
      if (tileW * 2 - off < dw) {
        ctx.drawImage(photo, tileW * 2 - off, 0, tileW, tileH);
      }
    } else {
      ctx.drawImage(backdropCache, 0, 0, dw, dh);
      for (let i = 0; i < nebulae.length; i++) {
        const n = nebulae[i];
        ctx.drawImage(n.tint === 0 ? nebulaA : nebulaB, n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
      }
    }

    if (planet && !hasPhoto) {
      const pk = `${st.wallAccent}_${st.wallColor}_${planet.r}_${planet.hasRing}`;
      if (!planetSprite || planetKey !== pk) {
        planetSprite = bakePlanet(planet.r, planet.hasRing, st);
        planetKey = pk;
      }
      ctx.drawImage(planetSprite.canvas, planet.x - planetSprite.pad, planet.y - planetSprite.pad);
      const mx = planet.x + Math.cos(moonAngle) * (planet.r * 1.9);
      const my = planet.y + Math.sin(moonAngle) * (planet.r * 0.45);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(220, 238, 255, 0.72)';
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      ctx.fillRect(s.x | 0, s.y | 0, s.size, s.size);
    }

    for (let i = 0; i < shootingStars.length; i++) {
      const ss = shootingStars[i];
      const a = Math.max(0, ss.life / ss.maxLife);
      ctx.strokeStyle = `rgba(210,240,255,${(a * 0.85).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(ss.x - ss.vx * 0.065, ss.y - ss.vy * 0.065);
      ctx.stroke();
    }
  }

  return { init, update, draw };
})();
