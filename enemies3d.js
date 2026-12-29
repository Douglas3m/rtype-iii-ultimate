// Motor 3D Cacheado para Inimigos Bydo e Chefes Colossais do R-TYPE III Ultimate (iGPU Friendly)
window.RTypeEnemies3D = (() => {
  const fighterCache = new Map();
  const bossCache = new Map();

  function hexToRgb(hex) {
    const clean = (hex || '#f43f5e').replace('#', '').trim();
    if (clean.length === 6) {
      return { r: parseInt(clean.slice(0, 2), 16) || 0, g: parseInt(clean.slice(2, 4), 16) || 0, b: parseInt(clean.slice(4, 6), 16) || 0 };
    }
    return { r: 244, g: 63, b: 94 };
  }

  function shade(hex, intensity, spec = 0, flash = 0) {
    const { r, g, b } = hexToRgb(hex);
    const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const f = Math.min(1, flash * 4);
    return `rgb(${cl(r * intensity + 255 * (spec + f * 0.65))},${cl(g * intensity + 255 * (spec + f * 0.65))},${cl(b * intensity + 255 * (spec + f * 0.65))})`;
  }

  function rotate3D(p, rx, ry) {
    let [x, y, z] = p;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const y1 = y * cx - z * sx, z1 = y * sx + z * cx;
    y = y1; z = z1;
    const cy = Math.cos(ry), sy = Math.sin(ry);
    return [x * cy + z * sy, y, -x * sy + z * cy];
  }

  function getFighterMesh(r, heavy) {
    const key = `${Math.round(r)}_${heavy ? 1 : 0}`;
    let m = fighterCache.get(key);
    if (m) return m;
    const w = heavy ? r * 1.15 : r * 1.0;
    const h = heavy ? r * 1.1 : r * 0.9;
    const z = r * 0.45;
    // Aponta para a ESQUERDA (-X) em direção ao jogador
    const verts = [
      [-w, 0, 0], [w * 0.75, 0, z], [0, 0, z * 1.15], [w * 0.9, 0, 0], [0, 0, -z * 0.6],
      [w * 0.15, -h * 0.5, 0], [w * 0.15, h * 0.5, 0], [w * 0.65, -h, -2], [w * 0.65, h, -2]
    ];
    const faces = [
      { idx: [0, 5, 2], mat: 'hull' }, { idx: [0, 2, 6], mat: 'hull' },
      { idx: [2, 5, 1], mat: 'core' }, { idx: [2, 1, 6], mat: 'core' },
      { idx: [1, 5, 3], mat: 'hull' }, { idx: [1, 3, 6], mat: 'hull' },
      { idx: [0, 7, 5], mat: 'accent', doubleSided: true },
      { idx: [0, 6, 8], mat: 'accent', doubleSided: true },
      { idx: [5, 7, 3], mat: 'hull', doubleSided: true },
      { idx: [6, 3, 8], mat: 'hull', doubleSided: true }
    ];
    m = { verts, faces };
    fighterCache.set(key, m);
    return m;
  }

  function getBossMesh(r, hpRatio, shape = 'dreadnought') {
    const bucket = hpRatio > 0.66 ? 3 : hpRatio > 0.34 ? 2 : 1;
    const key = `${shape}_${Math.round(r)}_${bucket}`;
    let m = bossCache.get(key);
    if (m) return m;

    const verts = [];
    const faces = [];

    if (shape === 'citadel') {
      // Fortaleza Monólito Vertical Cristalina (alta, blindada e angular)
      verts.push(
        [-r * 0.9, 0, 0.2], [0, -r * 1.15, 0.1], [r * 0.85, -r * 0.72, 0.2],
        [r * 0.95, 0, r * 0.5], [r * 0.85, r * 0.72, 0.2], [0, r * 1.15, 0.1],
        [0, 0, r * 0.78]
      );
      faces.push(
        { idx: [0, 1, 6], mat: 'hull' }, { idx: [1, 2, 6], mat: 'accent' },
        { idx: [2, 3, 6], mat: 'core' }, { idx: [3, 4, 6], mat: 'core' },
        { idx: [4, 5, 6], mat: 'accent' }, { idx: [5, 0, 6], mat: 'hull' }
      );
      if (bucket >= 2) {
        const b = verts.length;
        verts.push([-r * 0.4, -r * 1.0, 2], [-r * 1.15, -r * 0.75, 0], [-r * 0.2, -r * 1.48, -2]);
        faces.push({ idx: [b, b + 1, b + 2], mat: 'accent', doubleSided: true });
      }
      if (bucket >= 3) {
        const b = verts.length;
        verts.push([-r * 0.4, r * 1.0, 2], [-r * 1.15, r * 0.75, 0], [-r * 0.2, r * 1.48, -2]);
        faces.push({ idx: [b, b + 2, b + 1], mat: 'accent', doubleSided: true });
      }
    } else if (shape === 'hydra') {
      // Hidra Biomecânica Tridente (3 cristas frontais ameaçadoras)
      verts.push(
        [-r * 1.25, 0, 0.4], [-r * 0.95, -r * 0.75, 0.2], [-r * 0.95, r * 0.75, 0.2],
        [0, 0, r * 0.72], [r * 0.95, -r * 0.55, 0], [r * 0.95, r * 0.55, 0], [r * 1.15, 0, 0.2]
      );
      faces.push(
        { idx: [0, 1, 3], mat: 'accent' }, { idx: [0, 3, 2], mat: 'accent' },
        { idx: [1, 4, 3], mat: 'hull' }, { idx: [3, 5, 2], mat: 'hull' },
        { idx: [3, 4, 6], mat: 'core' }, { idx: [3, 6, 5], mat: 'core' }
      );
      if (bucket >= 2) {
        const b = verts.length;
        verts.push([-r * 0.5, -r * 0.65, 2], [-r * 1.35, -r * 1.1, 1], [r * 0.3, -r * 1.2, -2]);
        faces.push({ idx: [b, b + 1, b + 2], mat: 'hull', doubleSided: true });
      }
      if (bucket >= 3) {
        const b = verts.length;
        verts.push([-r * 0.5, r * 0.65, 2], [-r * 1.35, r * 1.1, 1], [r * 0.3, r * 1.2, -2]);
        faces.push({ idx: [b, b + 2, b + 1], mat: 'hull', doubleSided: true });
      }
    } else if (shape === 'leviathan') {
      // Leviatã Manta Espacial (asas varridas gigantes + pinças longas)
      verts.push(
        [-r * 1.35, -r * 0.35, 0.3], [-r * 1.35, r * 0.35, 0.3], [-r * 0.45, 0, r * 0.55],
        [r * 0.25, -r * 1.42, -2], [r * 0.25, r * 1.42, -2], [r * 1.05, 0, r * 0.25], [r * 0.2, 0, r * 0.68]
      );
      faces.push(
        { idx: [0, 3, 2], mat: 'accent', doubleSided: true }, { idx: [1, 2, 4], mat: 'accent', doubleSided: true },
        { idx: [2, 3, 6], mat: 'hull', doubleSided: true }, { idx: [2, 6, 4], mat: 'hull', doubleSided: true },
        { idx: [6, 3, 5], mat: 'core', doubleSided: true }, { idx: [6, 5, 4], mat: 'core', doubleSided: true }
      );
    } else if (shape === 'starforge') {
      // Anel Estelar Orbital (octógono blindado ao redor de núcleo flutuante)
      verts.push([0, 0, r * 0.72]); // 0: centro
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 1.18 : r * 0.86;
        verts.push([Math.cos(a) * rad, Math.sin(a) * rad, i % 2 === 0 ? 3 : -2]);
      }
      for (let i = 0; i < 8; i++) {
        const n = 1 + ((i + 1) % 8);
        faces.push({ idx: [0, 1 + i, n], mat: i % 2 === 0 ? 'accent' : 'hull', doubleSided: true });
      }
    } else if (shape === 'emperor') {
      // Imperador Bydo Supremo (nave-mãe colossal em X coroada!)
      verts.push(
        [-r * 1.2, 0, 0.3], [0, 0, r * 0.85], [r * 1.15, 0, 0.2],
        [-r * 0.3, -r * 0.7, 0.2], [-r * 0.3, r * 0.7, 0.2],
        [r * 0.65, -r * 0.8, 0.1], [r * 0.65, r * 0.8, 0.1]
      );
      faces.push(
        { idx: [0, 3, 1], mat: 'core' }, { idx: [0, 1, 4], mat: 'core' },
        { idx: [1, 3, 5], mat: 'hull' }, { idx: [1, 6, 4], mat: 'hull' },
        { idx: [1, 5, 2], mat: 'accent' }, { idx: [1, 2, 6], mat: 'accent' }
      );
      // 4 lâminas colossais em X
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const b = verts.length;
          verts.push([sx * r * 0.25, sy * r * 0.55, 2], [sx * r * 1.12, sy * r * 1.38, -2], [sx * r * 0.75, sy * r * 0.62, 1]);
          faces.push({ idx: [b, b + 1, b + 2], mat: sx < 0 ? 'accent' : 'hull', doubleSided: true });
        }
      }
    } else {
      // Dreadnought Clássico (mandíbulas blindadas que quebram conforme o HP cai)
      verts.push(
        [-r * 1.05, 0, 0.2], [r * 0.85, 0, r * 0.38], [0, 0, r * 0.62], [r * 0.92, 0, 0],
        [-r * 0.15, -r * 0.6, 0.1], [-r * 0.15, r * 0.6, 0.1], [r * 0.68, -r * 0.68, 0], [r * 0.68, r * 0.68, 0]
      );
      faces.push(
        { idx: [0, 4, 2], mat: 'hull' }, { idx: [0, 2, 5], mat: 'hull' },
        { idx: [2, 4, 6], mat: 'core' }, { idx: [2, 7, 5], mat: 'core' },
        { idx: [2, 6, 1], mat: 'hull' }, { idx: [2, 1, 7], mat: 'hull' },
        { idx: [1, 6, 3], mat: 'accent' }, { idx: [1, 3, 7], mat: 'accent' }
      );
      if (bucket >= 2) {
        const b = verts.length;
        verts.push([-r * 0.1, -r * 0.52, 2], [-r * 0.75, -r * 1.35, -3], [r * 0.6, -r * 1.25, 2], [r * 0.58, -r * 0.6, 2]);
        faces.push({ idx: [b, b + 1, b + 2], mat: 'accent', doubleSided: true }, { idx: [b, b + 2, b + 3], mat: 'hull', doubleSided: true });
      }
      if (bucket >= 3) {
        const b = verts.length;
        verts.push([-r * 0.1, r * 0.52, 2], [-r * 0.75, r * 1.35, -3], [r * 0.6, r * 1.25, 2], [r * 0.58, r * 0.6, 2]);
        faces.push({ idx: [b, b + 2, b + 1], mat: 'accent', doubleSided: true }, { idx: [b, b + 3, b + 2], mat: 'hull', doubleSided: true });
      }
    }

    m = { verts, faces };
    bossCache.set(key, m);
    return m;
  }

  function renderMesh(ctx, x, y, mesh, rx, ry, palette, flash = 0) {
    const fov = 260;
    const light = [-0.4, -0.5, 0.75];
    const proj = mesh.verts.map((v) => {
      const r = rotate3D(v, rx, ry);
      const d = fov / (fov - r[2]);
      return { x: x + r[0] * d, y: y + r[1] * d, rx: r[0], ry: r[1], rz: r[2] };
    });

    const list = [];
    for (const f of mesh.faces) {
      const a = proj[f.idx[0]], b = proj[f.idx[1]], c = proj[f.idx[2]];
      const ux = b.rx - a.rx, uy = b.ry - a.ry, uz = b.rz - a.rz;
      const vx = c.rx - a.rx, vy = c.ry - a.ry, vz = c.rz - a.rz;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      if (!f.doubleSided && nz < -0.14) continue;
      const dot = Math.max(0, nx * light[0] + ny * light[1] + Math.abs(nz) * light[2]);
      const base = f.mat === 'core' ? palette.core : f.mat === 'accent' ? palette.accent : palette.hull;
      list.push({
        pts: [a, b, c],
        avgZ: (a.rz + b.rz + c.rz) / 3,
        fill: shade(base, Math.min(1.3, 0.36 + dot * 0.82), f.mat === 'core' ? Math.pow(dot, 6) * 0.7 : 0.15, flash),
        stroke: shade(palette.accent, 0.6)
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
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnemy3D(ctx, e, time) {
    const heavy = e.type === 'heavy' || e.type === 'carrier' || e.type === 'turret';
    const mesh = getFighterMesh(e.r || 18, heavy);
    const rx = Math.sin(time * 2.8 + (e.phase || 0)) * 0.38;
    const palette =
      e.type === 'carrier' ? { hull: '#b45309', accent: '#fde047', core: '#ffffff' } :
      e.type === 'heavy'   ? { hull: '#581c87', accent: '#c084fc', core: '#f0abfc' } :
      e.type === 'turret'  ? { hull: '#334155', accent: '#f97316', core: '#fde047' } :
                             { hull: '#7f1d1d', accent: '#fb7185', core: '#fde047' };
    renderMesh(ctx, e.x, e.y, mesh, rx, 0.18, palette, e.hitFlash || 0);
  }

  function drawBoss3D(ctx, boss, time) {
    const ratio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 1;
    const shape = boss.shape || 'dreadnought';
    const mesh = getBossMesh(boss.r || boss.radius || 56, ratio, shape);
    const rx = shape === 'starforge' ? time * 0.85 : Math.sin(time * 1.5) * 0.25;
    const ry = 0.22 + Math.cos(time * 1.1) * 0.08;
    const hullMap = {
      dreadnought: '#5b1124',
      hydra:       '#3b0764',
      citadel:     '#0c4a6e',
      leviathan:   '#7c2d12',
      starforge:   '#1e1b4b',
      emperor:     '#450a0a'
    };
    renderMesh(ctx, boss.x, boss.y, mesh, rx, ry, {
      hull: hullMap[shape] || '#5b1124',
      accent: boss.color || '#f43f5e',
      core: boss.accent || '#fde047'
    }, boss.hitFlash || 0);

    // Núcleo energético pulsante do Chefe
    ctx.save();
    ctx.fillStyle = boss.accent || '#fde047';
    ctx.globalAlpha = 0.45 + Math.sin(time * 8) * 0.2;
    ctx.beginPath();
    ctx.arc(boss.x - 10, boss.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(boss.x - 10, boss.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return { drawEnemy3D, drawBoss3D };
})();
