// Motor 3D Fiel à R-90 Ragnarok (R-Type III SNES) + Revestimentos (NV 0–4) + Pods Giratórios Auto-Mira
// Otimizado para iGPU: cache de malhas + zero shadowBlur + iluminação direcional + reflexos metálicos vivos.
window.RTypeShip3D = (() => {
  const PRESET_SKINS = {
    cyan:     { label: '🔷 R-90 Original', hull: '#f1f5f9', stripe: '#ef4444', accent: '#38bdf8', canopy: '#0ea5e9' },
    phoenix:  { label: '🔥 Fênix',         hull: '#fff7ed', stripe: '#f97316', accent: '#fde047', canopy: '#ea580c' },
    crimson:  { label: '♦️ Carmesim',      hull: '#ffe4e6', stripe: '#e11d48', accent: '#fb7185', canopy: '#9f1239' },
    emerald:  { label: '💚 Esmeralda',     hull: '#ecfdf5', stripe: '#10b981', accent: '#34d399', canopy: '#047857' },
    amethyst: { label: '🔮 Ametista',      hull: '#f5f3ff', stripe: '#9333ea', accent: '#c084fc', canopy: '#6b21a8' },
    gold:     { label: '👑 Ouro Solar',    hull: '#fefce8', stripe: '#ca8a04', accent: '#fde047', canopy: '#a16207' },
    obsidian: { label: '🖤 Obsidiana',     hull: '#475569', stripe: '#ef4444', accent: '#22d3ee', canopy: '#0284c7' },
    arctic:   { label: '❄️ Ártico',        hull: '#f8fafc', stripe: '#0284c7', accent: '#7dd3fc', canopy: '#0369a1' },
    plasma:   { label: '💗 Plasma',        hull: '#fdf2f8', stripe: '#db2777', accent: '#f472b6', canopy: '#be185d' },
    cobalt:   { label: '🌌 Cobalto',       hull: '#eff6ff', stripe: '#2563eb', accent: '#60a5fa', canopy: '#1d4ed8' },
    venom:    { label: '🧪 Veneno',        hull: '#f7fee7', stripe: '#65a30d', accent: '#a3e635', canopy: '#3f6212' },
    prism:    { label: '🌈 Prismática',    hull: '#f8fafc', stripe: '#ec4899', accent: '#38f2ff', canopy: '#c084fc', rainbow: true }
  };

  const ARMOR_COLORS = ['#94a3b8', '#38bdf8', '#c084fc', '#facc15', '#fde047'];

  function hexToRgb(hex) {
    const clean = (hex || '#f1f5f9').replace('#', '').trim();
    if (clean.length === 6) {
      return { r: parseInt(clean.slice(0, 2), 16) || 0, g: parseInt(clean.slice(2, 4), 16) || 0, b: parseInt(clean.slice(4, 6), 16) || 0 };
    }
    return { r: 241, g: 245, b: 249 };
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    const f = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${f(r)}${f(g)}${f(b)}`;
  }

  function shadeColor(hex, intensity, spec = 0) {
    const { r, g, b } = hexToRgb(hex);
    const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return `rgb(${cl(r * intensity + 255 * spec)},${cl(g * intensity + 255 * spec)},${cl(b * intensity + 255 * spec)})`;
  }

  const meshCache = new Map();

  // Silhueta 3D para as 3 Naves Jogáveis: R-90 Ragnarok, R-99 Shadow e R-100 Titan
  function buildR90Mesh(shipForm, armorTier, isWingman, shipClass = 'r90') {
    const form = Math.max(1, Math.min(8, shipForm));
    const armor = Math.max(0, Math.min(4, armorTier));
    const s = isWingman ? 0.84 : 1.0;

    const isShadow   = shipClass === 'shadow' && !isWingman;
    const isTitan    = shipClass === 'titan' && !isWingman;
    const isValkyrie = shipClass === 'valkyrie' && !isWingman;
    const isNova     = shipClass === 'nova' && !isWingman;
    const isPhantom  = shipClass === 'phantom' && !isWingman;

    const noseX = (31 + Math.min(form, 6) * 1.4) * s * (isShadow || isPhantom ? 1.2 : isValkyrie ? 1.12 : isTitan || isNova ? 0.96 : 1.0);
    const tailX = (-21 - Math.min(form, 6) * 1.0) * s * (isTitan || isNova ? 1.12 : 1.0);
    const wingY = (17 + Math.min(form, 6) * 1.8) * s * (isValkyrie ? 1.28 : isTitan || isPhantom ? 1.22 : isShadow ? 1.12 : 1.0);
    const bodyY = (6.8 + armor * 0.55) * s * (isShadow || isPhantom ? 0.8 : isTitan || isNova ? 1.3 : 1.0);
    const depthZ = (7.4 + armor * 0.5) * s * (isTitan || isNova ? 1.22 : 1.0);

    const verts = [
      [noseX, 0, 0.4],                    // 0: ponta do canhão Wave Cannon
      [noseX * 0.62, -bodyY * 0.58, 1.5], // 1: proa sup
      [noseX * 0.62, bodyY * 0.58, 1.5],  // 2: proa inf
      [noseX * 0.35, 0, depthZ * 1.05],   // 3: dorso frente
      [tailX * 0.68, 0, depthZ * 0.85],   // 4: dorso trás
      [tailX, 0, 0],                      // 5: exaustor central
      [0, 0, -depthZ * 0.65],             // 6: barriga
      [-2 * s, -bodyY, 1.2],              // 7: entrada de ar sup
      [-2 * s, bodyY, 1.2],               // 8: entrada de ar inf
      [tailX * 0.82, -wingY, -1.6],       // 9: ponta asa sup
      [tailX * 0.82, wingY, -1.6],        // 10: ponta asa inf
      [tailX * 0.96, -wingY * 0.72, -1.2],// 11: faixa vermelha sup trás
      [tailX * 0.96, wingY * 0.72, -1.2], // 12: faixa vermelha inf trás
      [tailX * 0.92, -bodyY * 0.95, 0],   // 13: fuga interna sup
      [tailX * 0.92, bodyY * 0.95, 0],    // 14: fuga interna inf
      // Cabine bolha clássica R-90 (grande e cristalina)
      [noseX * 0.42, 0, depthZ * 1.48],   // 15: topo frente cabine
      [3 * s, -bodyY * 0.52, depthZ * 0.95], // 16: lateral sup cabine
      [3 * s, bodyY * 0.52, depthZ * 0.95],  // 17: lateral inf cabine
      [-7 * s, 0, depthZ * 1.1]           // 18: trás cabine
    ];

    const faces = [
      // Bico Wave Cannon ciano
      { idx: [0, 3, 1], mat: 'accent' },
      { idx: [0, 2, 3], mat: 'accent' },
      // Fuselagem branca/prata clássica R-90
      { idx: [1, 3, 7], mat: 'hull' },
      { idx: [2, 8, 3], mat: 'hull' },
      { idx: [3, 4, 7], mat: 'hull' },
      { idx: [3, 8, 4], mat: 'hull' },
      { idx: [4, 13, 7], mat: 'hull' },
      { idx: [4, 8, 14], mat: 'hull' },
      { idx: [4, 5, 13], mat: 'hull' },
      { idx: [4, 14, 5], mat: 'hull' },
      // Asas principais escuras/prata + Faixas VERMELHAS icônicas da R-90!
      { idx: [1, 7, 9], mat: 'hull', doubleSided: true },
      { idx: [2, 10, 8], mat: 'hull', doubleSided: true },
      { idx: [7, 11, 9], mat: 'stripe', doubleSided: true },
      { idx: [8, 10, 12], mat: 'stripe', doubleSided: true },
      { idx: [7, 13, 11], mat: 'hull', doubleSided: true },
      { idx: [8, 12, 14], mat: 'hull', doubleSided: true },
      // Casco inferior
      { idx: [0, 1, 6], mat: 'hull' },
      { idx: [0, 6, 2], mat: 'hull' },
      // Cabine bolha cristalina R-90
      { idx: [1, 15, 16], mat: 'canopy' },
      { idx: [2, 17, 15], mat: 'canopy' },
      { idx: [15, 18, 16], mat: 'canopy' },
      { idx: [15, 17, 18], mat: 'canopy' }
    ];

    // Revestimentos blindados (Armor Tier 1–4): placas extras no chassi!
    if (armor >= 1) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [noseX * 0.45, side * (bodyY + 2.2), 2.2],
          [-4 * s, side * (bodyY + 4.4), 2.8],
          [tailX * 0.6, side * (bodyY + 3.0), 1.4]
        );
        faces.push({ idx: [b, b + 1, b + 2], mat: 'armor', doubleSided: true });
      }
    }

    // Transformação Forma 3+: Canards dianteiros aerodinâmicos
    if (form >= 3) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [noseX * 0.72, side * bodyY * 0.65, 1.2],
          [noseX * 0.28, side * wingY * 0.72, 2.4],
          [noseX * 0.12, side * bodyY * 0.9, 1.0]
        );
        faces.push({ idx: [b, b + 1, b + 2], mat: 'stripe', doubleSided: true });
      }
    }

    // Transformação Forma 5+: Asas duplas em X de alta potência
    if (form >= 5) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [2 * s, side * bodyY * 0.9, depthZ * 0.7],
          [tailX * 0.45, side * wingY * 1.18, depthZ * 1.2],
          [tailX * 0.95, side * wingY * 0.92, depthZ * 0.45]
        );
        faces.push({ idx: [b, b + 1, b + 2], mat: 'accent', doubleSided: true });
      }
    }

    // Geometria exclusiva da R-99 Shadow (asas stealth varridas para frente)
    if (isShadow) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [noseX * 0.55, side * wingY * 0.92, -0.5],
          [noseX * 0.05, side * bodyY * 0.95, 1.8],
          [tailX * 0.35, side * wingY * 0.65, -0.8]
        );
        faces.push({ idx: [b, b + 1, b + 2], mat: 'accent', doubleSided: true });
      }
    }

    // Geometria exclusiva da R-100 Titan (naceles blindadas duplas pesadas)
    if (isTitan) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [noseX * 0.62, side * (bodyY + 4.2), 1.6],
          [tailX * 0.78, side * (bodyY + 5.8), 2.4],
          [tailX * 0.85, side * (bodyY + 1.5), -1.0]
        );
        faces.push({ idx: [b, b + 1, b + 2], mat: 'armor', doubleSided: true });
      }
    }

    // Geometria exclusiva da RX-200 Valkyrie (asas angélicas duplas + lanças de mísseis frontais)
    if (isValkyrie) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [noseX * 0.88, side * (bodyY + 2.5), 1.8],
          [noseX * 0.15, side * wingY * 1.18, 3.2],
          [tailX * 0.95, side * wingY * 1.08, -1.2],
          [tailX * 0.45, side * bodyY * 0.85, 2.0]
        );
        faces.push(
          { idx: [b, b + 1, b + 3], mat: 'accent', doubleSided: true },
          { idx: [b + 1, b + 2, b + 3], mat: 'stripe', doubleSided: true }
        );
      }
    }

    // Geometria exclusiva da RX-300 Hyperion Nova (pinças solares dianteiras + estabilizador triplo)
    if (isNova) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [noseX * 1.16, side * (bodyY * 0.95), 0.8],
          [noseX * 0.4, side * (bodyY * 1.45), 2.8],
          [tailX * 0.8, side * wingY * 1.15, 2.2]
        );
        faces.push({ idx: [b, b + 1, b + 2], mat: 'armor', doubleSided: true });
      }
      // Crista dorsal solar
      const c = verts.length;
      verts.push([noseX * 0.3, 0, depthZ * 1.75], [tailX * 0.9, 0, depthZ * 1.65], [tailX * 0.5, 0, depthZ * 0.7]);
      faces.push({ idx: [c, c + 1, c + 2], mat: 'accent', doubleSided: true });
    }

    // Geometria exclusiva da RX-999 Phantom Omega (lâminas quânticas flutuantes em X-Delta!)
    if (isPhantom) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push(
          [noseX * 0.92, side * (wingY * 0.65), 3.6],
          [noseX * 0.08, side * (wingY * 1.32), 4.4],
          [tailX * 0.88, side * (wingY * 0.92), -2.4],
          [tailX * 0.2, side * (wingY * 0.58), 2.2]
        );
        faces.push(
          { idx: [b, b + 1, b + 3], mat: 'canopy', doubleSided: true },
          { idx: [b + 1, b + 2, b + 3], mat: 'accent', doubleSided: true }
        );
      }
    }

    return { verts, faces, s, tailX, noseX, wingY, form, armor, shipClass };
  }

  function getMesh(form, armor, isWingman, shipClass = 'r90') {
    const key = `${Math.max(1, Math.min(8, form))}_${Math.max(0, Math.min(4, armor))}_${isWingman ? 1 : 0}_${shipClass}`;
    let m = meshCache.get(key);
    if (!m) { m = buildR90Mesh(form, armor, isWingman, shipClass); meshCache.set(key, m); }
    return m;
  }

  function rotatePoint(p, rollX, pitchY) {
    let [x, y, z] = p;
    const cx = Math.cos(rollX), sx = Math.sin(rollX);
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    y = y1; z = z1;
    const cy = Math.cos(pitchY), sy = Math.sin(pitchY);
    return [x * cy + z * sy, y, -x * sy + z * cy];
  }

  function drawShip3D(ctx, opts) {
    const {
      x, y, vy = 0, shipForm = 1, armorTier = 0, aimAngle = 0, hasAimTarget = false,
      skinId = 'cyan', customColors = null, hyperActive = false, overdriveActive = false,
      charge = 0, beamMode = 'mega', isWingman = false, shipClass = 'r90', time = 0
    } = opts;

    const preset = PRESET_SKINS[skinId] || PRESET_SKINS.cyan;
    let hullHex = customColors?.useCustom ? customColors.hull : preset.hull;
    let stripeHex = preset.stripe || '#ef4444';
    let accentHex = customColors?.useCustom ? customColors.accent : preset.accent;
    let canopyHex = customColors?.useCustom ? customColors.canopy : preset.canopy;
    const armorHex = ARMOR_COLORS[Math.max(0, Math.min(4, armorTier))];

    if (preset.rainbow && !customColors?.useCustom) {
      const h = (time * 95) % 360;
      hullHex = hslToHex(h, 75, 72);
      stripeHex = hslToHex((h + 120) % 360, 92, 58);
      accentHex = hslToHex((h + 60) % 360, 98, 65);
    }
    if (isWingman) {
      hullHex = '#e9d5ff';
      stripeHex = '#a855f7';
      accentHex = '#38f2ff';
    }
    if (hyperActive) accentHex = '#f97316';
    if (overdriveActive && !isWingman) {
      accentHex = '#fde047';
      stripeHex = '#f97316';
    }

    const mesh = getMesh(shipForm, armorTier, isWingman, shipClass);
    const rollX = Math.max(-0.58, Math.min(0.58, (vy / 280) * 0.52)) + Math.sin(time * 2.2 + (isWingman ? 2 : 0)) * 0.08;
    const pitchY = 0.14;
    const fov = 260;
    const light = [-0.25, -0.58, 0.77];

    const proj = mesh.verts.map((v) => {
      const r = rotatePoint(v, rollX, pitchY);
      const d = fov / (fov - r[2]);
      return { x: x + r[0] * d, y: y + r[1] * d, rx: r[0], ry: r[1], rz: r[2] };
    });

    // Luz ambiente projetada em torno da nave (realismo de iluminação sem shadowBlur!)
    ctx.save();
    ctx.fillStyle = hyperActive ? 'rgba(249,115,22,0.16)' : 'rgba(56,189,248,0.11)';
    ctx.beginPath();
    ctx.arc(x + 4, y, 36 + armorTier * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Propulsores incandescentes (cores vivas)
    const thrusters = mesh.form >= 5 ? [-10 * mesh.s, 0, 10 * mesh.s] : mesh.form >= 2 ? [-5.5 * mesh.s, 5.5 * mesh.s] : [0];
    const flameLen = (18 + mesh.form * 2.5 + Math.random() * 8) * mesh.s;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < thrusters.length; i++) {
      const ty = thrusters[i];
      const p1 = rotatePoint([mesh.tailX, ty, 0], rollX, pitchY);
      const p2 = rotatePoint([mesh.tailX - flameLen, ty, 0], rollX, pitchY);
      ctx.strokeStyle = hyperActive ? '#fb923c' : accentHex;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 6.5 * mesh.s;
      ctx.beginPath();
      ctx.moveTo(x + p1[0], y + p1[1]);
      ctx.lineTo(x + p2[0], y + p2[1]);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 2.6 * mesh.s;
      ctx.beginPath();
      ctx.moveTo(x + p1[0], y + p1[1]);
      ctx.lineTo(x + (p1[0] + p2[0]) * 0.55, y + (p1[1] + p2[1]) * 0.55);
      ctx.stroke();
    }
    ctx.restore();

    // Aura de carregamento Wave Cannon no bico
    if ((charge > 0.12 || hyperActive) && !isWingman) {
      const p0 = proj[0];
      const r = hyperActive ? 15 : 6 + charge * 12;
      ctx.save();
      ctx.fillStyle = hyperActive || beamMode === 'hyper' ? 'rgba(249,115,22,0.52)' : 'rgba(56,242,255,0.5)';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Painter's Algorithm + iluminação especular realista
    const list = [];
    for (const f of mesh.faces) {
      const a = proj[f.idx[0]], b = proj[f.idx[1]], c = proj[f.idx[2]];
      const ux = b.rx - a.rx, uy = b.ry - a.ry, uz = b.rz - a.rz;
      const vx = c.rx - a.rx, vy1 = c.ry - a.ry, vz = c.rz - a.rz;
      let nx = uy * vz - uz * vy1, ny = uz * vx - ux * vz, nz = ux * vy1 - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      if (!f.doubleSided && nz < -0.14) continue;

      const dot = Math.max(0, nx * light[0] + ny * light[1] + Math.abs(nz) * light[2]);
      const base =
        f.mat === 'canopy' ? canopyHex :
        f.mat === 'stripe' ? stripeHex :
        f.mat === 'armor'  ? armorHex :
        f.mat === 'accent' ? accentHex : hullHex;
      const ambient = f.mat === 'accent' || f.mat === 'stripe' ? 0.56 : f.mat === 'canopy' ? 0.48 : 0.42;
      const spec = f.mat === 'canopy' ? Math.pow(dot, 5) * 0.85 : f.mat === 'armor' ? Math.pow(dot, 6) * 0.55 : Math.pow(dot, 8) * 0.25;
      list.push({
        pts: [a, b, c],
        avgZ: (a.rz + b.rz + c.rz) / 3,
        fill: shadeColor(base, Math.min(1.32, ambient + dot * 0.82), spec),
        stroke: f.mat === 'armor' ? armorHex : shadeColor(accentHex, 0.55)
      });
    }
    list.sort((a, b) => a.avgZ - b.avgZ);

    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const fc = list[i];
      ctx.beginPath();
      ctx.moveTo(fc.pts[0].x, fc.pts[0].y);
      ctx.lineTo(fc.pts[1].x, fc.pts[1].y);
      ctx.lineTo(fc.pts[2].x, fc.pts[2].y);
      ctx.closePath();
      ctx.fillStyle = fc.fill;
      ctx.fill();
      ctx.strokeStyle = fc.stroke;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    // PODS DE CANHÕES GIRATÓRIOS 3D (Transformação Forma 2+): VIRAM fisicamente para mirar nos inimigos!
    if (mesh.form >= 2 && !isWingman) {
      const podOffsets = mesh.form >= 4 ? [-22, 22] : [-18];
      for (const py of podOffsets) {
        const px = x - 2;
        const ppy = y + py;
        ctx.save();
        ctx.translate(px, ppy);
        ctx.rotate(hasAimTarget ? aimAngle : 0);
        // Corpo da torre acoplada
        ctx.fillStyle = armorTier >= 2 ? armorHex : '#cbd5e1';
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-6, -3.5, 13, 7, 3);
        ctx.fill();
        ctx.stroke();
        // Cano que aponta exatamente para o inimigo!
        ctx.fillStyle = hasAimTarget ? '#fde047' : accentHex;
        ctx.fillRect(6, -1.6, 8, 3.2);
        ctx.restore();
      }
    }

    if (isWingman) {
      ctx.fillStyle = accentHex;
      ctx.font = '700 8px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BOT ALIADA', x, y + 24);
    }
    ctx.restore();
  }

  return { PRESET_SKINS, drawShip3D };
})();
