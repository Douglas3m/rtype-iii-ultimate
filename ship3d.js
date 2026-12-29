// Motor 3D Horizontal para R-90 Ragnarok e Nave Aliada Bot (8 Transformações 3D + 12 Paletas + RGB Livre)
// Cache de malhas + zero shadowBlur para rodar liso a 60 FPS em GPUs integradas (Intel HD/UHD, AMD Vega).
window.RTypeShip3D = (() => {
  const PRESET_SKINS = {
    cyan:     { label: '🔷 R-90 Clássica', hull: '#cbd5e1', accent: '#38bdf8', canopy: '#0284c7' },
    phoenix:  { label: '🔥 Fênix',         hull: '#fb923c', accent: '#fde047', canopy: '#ea580c' },
    crimson:  { label: '♦️ Carmesim',      hull: '#f43f5e', accent: '#fda4af', canopy: '#9f1239' },
    emerald:  { label: '💚 Esmeralda',     hull: '#34d399', accent: '#a7f3d0', canopy: '#047857' },
    amethyst: { label: '🔮 Ametista',      hull: '#a855f7', accent: '#e9d5ff', canopy: '#6b21a8' },
    gold:     { label: '👑 Ouro Solar',    hull: '#eab308', accent: '#fef08a', canopy: '#a16207' },
    obsidian: { label: '🖤 Obsidiana',     hull: '#334155', accent: '#22d3ee', canopy: '#0f172a' },
    arctic:   { label: '❄️ Ártico',        hull: '#e2e8f0', accent: '#7dd3fc', canopy: '#0284c7' },
    plasma:   { label: '💗 Plasma',        hull: '#ec4899', accent: '#f9a8d4', canopy: '#be185d' },
    cobalt:   { label: '🌌 Cobalto',       hull: '#3b82f6', accent: '#93c5fd', canopy: '#1d4ed8' },
    venom:    { label: '🧪 Veneno',        hull: '#84cc16', accent: '#d9f99d', canopy: '#3f6212' },
    prism:    { label: '🌈 Prismática',    hull: '#38f2ff', accent: '#fde047', canopy: '#c084fc', rainbow: true }
  };

  function hexToRgb(hex) {
    const clean = (hex || '#94a3b8').replace('#', '').trim();
    if (clean.length === 6) {
      return { r: parseInt(clean.slice(0, 2), 16) || 0, g: parseInt(clean.slice(2, 4), 16) || 0, b: parseInt(clean.slice(4, 6), 16) || 0 };
    }
    return { r: 148, g: 163, b: 184 };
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

  // Malha 3D Horizontal: +X = nariz, -X = traseira, Y = asas cima/baixo, Z = profundidade lateral
  function buildHorizontalMesh(shipForm, isWingman) {
    const form = Math.max(1, Math.min(8, shipForm));
    const s = isWingman ? 0.85 : 1.0;
    const noseX = (27 + Math.min(form, 6) * 2.0) * s;
    const tailX = (-18 - Math.min(form, 6) * 1.2) * s;
    const wingY = (15 + Math.min(form, 6) * 2.2) * s;
    const bodyY = (6.5 + Math.min(form, 5) * 0.5) * s;
    const depthZ = (7.0 + Math.min(form, 6) * 0.6) * s;

    const verts = [
      [noseX, 0, 0.5],               // 0: nariz
      [noseX * 0.4, 0, depthZ],      // 1: dorso frente
      [tailX * 0.7, 0, depthZ * 0.8],// 2: dorso trás
      [tailX, 0, 0],                 // 3: cauda
      [0, 0, -depthZ * 0.65],        // 4: barriga
      [0, -bodyY, 1],                // 5: lateral sup
      [0, bodyY, 1],                 // 6: lateral inf
      [tailX * 0.85, -wingY, -1.5],  // 7: ponta asa sup
      [tailX * 0.85, wingY, -1.5],   // 8: ponta asa inf
      [tailX * 0.9, -bodyY, -0.4],   // 9: fuga sup
      [tailX * 0.9, bodyY, -0.4],    // 10: fuga inf
      [noseX * 0.22, 0, depthZ * 1.3],// 11: cabine topo
      [4 * s, -bodyY * 0.45, depthZ * 0.75], // 12: cabine sup
      [4 * s, bodyY * 0.45, depthZ * 0.75],  // 13: cabine inf
      [-6 * s, 0, depthZ * 0.88]     // 14: cabine trás
    ];

    const faces = [
      { idx: [0, 1, 5], mat: 'hull' }, { idx: [0, 6, 1], mat: 'hull' },
      { idx: [1, 2, 5], mat: 'hull' }, { idx: [1, 6, 2], mat: 'hull' },
      { idx: [2, 9, 5], mat: 'hull' }, { idx: [2, 3, 9], mat: 'hull' },
      { idx: [2, 6, 10], mat: 'hull' }, { idx: [2, 10, 3], mat: 'hull' },
      { idx: [5, 9, 7], mat: 'wing', doubleSided: true },
      { idx: [6, 8, 10], mat: 'wing', doubleSided: true },
      { idx: [0, 5, 7], mat: 'accent', doubleSided: true },
      { idx: [0, 8, 6], mat: 'accent', doubleSided: true },
      { idx: [0, 5, 4], mat: 'hull' }, { idx: [0, 4, 6], mat: 'hull' },
      { idx: [0, 11, 12], mat: 'canopy' }, { idx: [0, 13, 11], mat: 'canopy' },
      { idx: [11, 14, 12], mat: 'canopy' }, { idx: [11, 13, 14], mat: 'canopy' }
    ];

    if (form >= 3) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push([noseX * 0.52, side * bodyY * 0.7, 0.5], [noseX * 0.15, side * wingY * 0.72, 2.2], [noseX * 0.05, side * bodyY * 0.9, 0.6]);
        faces.push({ idx: [b, b + 1, b + 2], mat: 'accent', doubleSided: true });
      }
    }
    if (form >= 5) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push([0, side * bodyY * 0.85, depthZ * 0.6], [tailX * 0.4, side * wingY * 1.15, depthZ * 1.15], [tailX * 0.95, side * wingY * 0.9, depthZ * 0.4]);
        faces.push({ idx: [b, b + 1, b + 2], mat: 'wing', doubleSided: true });
      }
    }
    if (form >= 7) {
      for (const side of [-1, 1]) {
        const b = verts.length;
        verts.push([noseX * 1.12, side * bodyY * 1.1, 1.4], [0, side * bodyY * 1.6, 2.4], [0, side * bodyY * 0.9, -0.4]);
        faces.push({ idx: [b, b + 1, b + 2], mat: 'accent', doubleSided: true });
      }
    }
    return { verts, faces, s, tailX, noseX, wingY, form };
  }

  function getMesh(form, isWingman) {
    const key = `${Math.max(1, Math.min(8, form))}_${isWingman ? 1 : 0}`;
    let m = meshCache.get(key);
    if (!m) { m = buildHorizontalMesh(form, isWingman); meshCache.set(key, m); }
    return m;
  }

  function rotatePoint(p, rollX, pitchY) {
    let [x, y, z] = p;
    // Roll em torno do eixo X (inclina asas 3D quando sobe/desce!)
    const cx = Math.cos(rollX), sx = Math.sin(rollX);
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    y = y1; z = z1;
    // Pitch sutil em Y
    const cy = Math.cos(pitchY), sy = Math.sin(pitchY);
    return [x * cy + z * sy, y, -x * sy + z * cy];
  }

  function drawShip3D(ctx, opts) {
    const {
      x, y, vy = 0, shipForm = 1, skinId = 'cyan', customColors = null,
      hyperActive = false, charge = 0, beamMode = 'mega', isWingman = false, time = 0
    } = opts;

    const preset = PRESET_SKINS[skinId] || PRESET_SKINS.cyan;
    let hullHex = customColors?.useCustom ? customColors.hull : preset.hull;
    let accentHex = customColors?.useCustom ? customColors.accent : preset.accent;
    let canopyHex = customColors?.useCustom ? customColors.canopy : preset.canopy;

    if (preset.rainbow && !customColors?.useCustom) {
      const h = (time * 95) % 360;
      hullHex = hslToHex(h, 80, 58);
      accentHex = hslToHex((h + 60) % 360, 95, 68);
      canopyHex = hslToHex((h + 180) % 360, 85, 52);
    }
    if (isWingman) {
      hullHex = '#c084fc';
      accentHex = '#38f2ff';
    }
    if (hyperActive) accentHex = '#f97316';

    const mesh = getMesh(shipForm, isWingman);
    const rollX = Math.max(-0.62, Math.min(0.62, (vy / 280) * 0.55)) + Math.sin(time * 2.4 + (isWingman ? 2 : 0)) * 0.1;
    const pitchY = 0.14;
    const fov = 260;
    const light = [-0.35, -0.55, 0.75];

    const proj = mesh.verts.map((v) => {
      const r = rotatePoint(v, rollX, pitchY);
      const d = fov / (fov - r[2]);
      return { x: x + r[0] * d, y: y + r[1] * d, rx: r[0], ry: r[1], rz: r[2] };
    });

    // Propulsores horizontais (para trás -X) sem gradientes caros
    const thrusters = mesh.form >= 5 ? [-10 * mesh.s, 0, 10 * mesh.s] : mesh.form >= 2 ? [-5.5 * mesh.s, 5.5 * mesh.s] : [0];
    const flameLen = (16 + mesh.form * 2.4 + Math.random() * 7) * mesh.s;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < thrusters.length; i++) {
      const ty = thrusters[i];
      const p1 = rotatePoint([mesh.tailX, ty, 0], rollX, pitchY);
      const p2 = rotatePoint([mesh.tailX - flameLen, ty, 0], rollX, pitchY);
      ctx.strokeStyle = hyperActive ? '#f97316' : accentHex;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 6 * mesh.s;
      ctx.beginPath();
      ctx.moveTo(x + p1[0], y + p1[1]);
      ctx.lineTo(x + p2[0], y + p2[1]);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 2.4 * mesh.s;
      ctx.beginPath();
      ctx.moveTo(x + p1[0], y + p1[1]);
      ctx.lineTo(x + (p1[0] + p2[0]) * 0.5, y + (p1[1] + p2[1]) * 0.5);
      ctx.stroke();
    }
    ctx.restore();

    // Aura de carregamento no bico
    if ((charge > 0.12 || hyperActive) && !isWingman) {
      const p0 = proj[0];
      const r = hyperActive ? 14 : 6 + charge * 11;
      ctx.save();
      ctx.fillStyle = hyperActive || beamMode === 'hyper' ? 'rgba(249,115,22,0.45)' : 'rgba(56,189,248,0.45)';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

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
      const intensity = Math.min(1.3, (f.mat === 'accent' ? 0.55 : f.mat === 'canopy' ? 0.48 : 0.36) + dot * 0.82);
      const spec = f.mat === 'canopy' ? Math.pow(dot, 6) * 0.72 : Math.pow(dot, 10) * 0.22;
      const base = f.mat === 'canopy' ? canopyHex : f.mat === 'accent' ? accentHex : hullHex;
      list.push({ pts: [a, b, c], avgZ: (a.rz + b.rz + c.rz) / 3, fill: shadeColor(base, intensity, spec), stroke: shadeColor(accentHex, 0.65) });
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
